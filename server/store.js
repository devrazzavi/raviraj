import fs from 'node:fs';
import path from 'node:path';
import { Binary, MongoClient } from 'mongodb';
import { defaultContent } from './defaults.js';
import { cleanContent, detectType } from './validate.js';

const readJson = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null);

// Content, messages and uploaded files all live in MongoDB, so one database backup covers everything.
export async function createStore({ uri, dbName, legacyDir }) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  const db = client.db(dbName || undefined);
  const content = db.collection('content');
  const history = db.collection('history');
  const messages = db.collection('messages');
  const files = db.collection('files');

  const saveFile = (name, data) =>
    files.updateOne({ _id: name }, { $setOnInsert: { data: new Binary(data), type: detectType(data) } }, { upsert: true });

  // Photos that ship with the site.
  const seed = path.join(import.meta.dirname, 'seed');
  for (const name of fs.readdirSync(seed)) await saveFile(name, fs.readFileSync(path.join(seed, name)));

  // First run only: bring over anything saved by the earlier file-based version.
  if (!(await content.findOne({ _id: 'site' }))) {
    const old = legacyDir && readJson(path.join(legacyDir, 'content.json'));
    if (old) {
      const uploads = path.join(legacyDir, 'uploads');
      if (fs.existsSync(uploads)) {
        for (const name of fs.readdirSync(uploads)) await saveFile(name, fs.readFileSync(path.join(uploads, name)));
      }
      const oldMessages = readJson(path.join(legacyDir, 'messages.json')) ?? [];
      for (const { id, ...m } of oldMessages) await messages.updateOne({ _id: id }, { $setOnInsert: m }, { upsert: true });
    }
    const first = cleanContent(old ? { ...defaultContent, ...old, sections: { ...defaultContent.sections, ...old.sections } } : defaultContent);
    await content.updateOne({ _id: 'site' }, { $setOnInsert: { value: first } }, { upsert: true });
  }

  return {
    close: () => client.close(),
    getContent: async () => cleanContent((await content.findOne({ _id: 'site' }))?.value ?? defaultContent),
    async saveContent(value) {
      const previous = await content.findOne({ _id: 'site' });
      // Keep the last 10 versions as a safety net.
      if (previous) await history.insertOne({ value: previous.value, savedAt: new Date() });
      const extra = await history.find({}, { projection: { _id: 1 } }).sort({ savedAt: -1 }).skip(10).toArray();
      if (extra.length) await history.deleteMany({ _id: { $in: extra.map((x) => x._id) } });
      await content.updateOne({ _id: 'site' }, { $set: { value } }, { upsert: true });
    },
    getFile: (name) => files.findOne({ _id: name }),
    saveFile,
    getMessages: async () =>
      (await messages.find().sort({ date: -1 }).limit(1000).toArray()).map(({ _id, ...m }) => ({ id: _id, ...m })),
    addMessage: ({ id, ...m }) => messages.insertOne({ _id: id, ...m }),
    markMessage: (id, read) => messages.updateOne({ _id: id }, { $set: { read } }),
    deleteMessage: (id) => messages.deleteOne({ _id: id }),
  };
}
