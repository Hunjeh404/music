'use client';

import ArchiveWorkspace from './archive-workspace';
import { sitesArchiveBackend } from '../lib/archive-backend';

export default function Home() {
  return <ArchiveWorkspace backend={sitesArchiveBackend}/>;
}
