import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import Portfolio from './components/Portfolio.jsx';
import Admin from './admin/Admin.jsx';
import Post from './components/Post.jsx';

const slug = location.pathname.match(/^\/writeups\/([^/]+)/)?.[1];
const Page = location.pathname.startsWith('/admin') ? Admin : slug ? Post : Portfolio;
createRoot(document.getElementById('root')).render(<Page slug={slug} />);
