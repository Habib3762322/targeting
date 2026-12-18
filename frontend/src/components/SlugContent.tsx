'use client';

import { useEffect, useState } from 'react';
import FileList from './FileList';
import FileViewer from './FileViewer';
import SearchPage from './SearchPage';
import SettingsPage from './SettingsPage';
import TracePage from './TracePage';
import CitationsPage from './CitationsPage';
import RagChat from './RagChat';
import KnowledgeGraphPage from './KnowledgeGraphPage';
import OutputStudio from './OutputStudio';
import CitationGraphPage from './CitationGraphPage';
import GuidePage from './GuidePage';

export default function SlugContent({ slug, locale }: { slug: string[]; locale: string }) {
  const path = slug.join('/');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSelectedFile(params.get('file'));
  }, []);

  useEffect(() => {
    const onPop = () => {
      const params = new URLSearchParams(window.location.search);
      setSelectedFile(params.get('file'));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openPreview = (fileId: string) => {
    setSelectedFile(fileId);
    const url = new URL(window.location.href);
    url.searchParams.set('file', fileId);
    window.history.pushState({}, '', url.toString());
  };

  const closePreview = () => {
    setSelectedFile(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('file');
    window.history.pushState({}, '', url.toString());
  };

  if (slug.length === 1 && slug[0] === 'settings') {
    return <SettingsPage locale={locale} />;
  }

  if (slug.length === 1 && slug[0] === 'citations') {
    return <CitationsPage locale={locale} />;
  }

  if (slug.length === 1 && slug[0] === 'guide') {
    return <GuidePage locale={locale} />;
  }

  // RAG Chat
  if (slug[0] === 'chat' && slug[1] === 'rag') {
    return <RagChat locale={locale} />;
  }

  if (slug[0] === 'search' && slug[1] === 'trace') {
    return <TracePage locale={locale} />;
  }

  if (slug[0] === 'search' && slug[1] === 'knowledge-graph') {
    return <KnowledgeGraphPage locale={locale} />;
  }

  if (slug[0] === 'search' && slug[1] === 'output-studio') {
    return <OutputStudio locale={locale} />;
  }

  if (slug[0] === 'search' && slug[1] === 'citation-graph') {
    return <CitationGraphPage locale={locale} />;
  }

  if (slug[0] === 'search' && slug[1]) {
    const mode = slug[1] as 'semantic' | 'keyword' | 'hybrid';
    if (['semantic', 'keyword', 'hybrid'].includes(mode)) {
      return <SearchPage locale={locale} mode={mode} />;
    }
  }

  return (
    <>
      <FileList path={path} locale={locale} onPreview={openPreview} />
      {selectedFile && (
        <FileViewer path={path} fileId={selectedFile} locale={locale} onClose={closePreview} />
      )}
    </>
  );
}