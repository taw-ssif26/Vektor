'use client';

import React, { useEffect, useState } from 'react';
import MultiFilePlayground, { ProjectFile } from '@/components/MultiFilePlayground';
import { apiFetch } from '@/lib/api';
import { Skeleton } from '@/components/DataStates';

export default function StandalonePlaygroundPage() {
  const [files, setFiles] = useState<ProjectFile[] | null>(null);

  useEffect(() => {
    apiFetch('/student/playground')
      .then((res) => setFiles(res.files))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-500">
          Browser-Isolated Multi-File Workspace
        </div>
        <h1 className="text-2xl font-bold mt-0.5">HTML / CSS / JavaScript Code Playground</h1>
        <p className="text-xs text-zinc-500 mt-1">
          Create multiple files, test DOM & CSS layouts in real time, inspect console output, and autosave your personal scratchpad.
        </p>
      </div>

      {files ? (
        <MultiFilePlayground
          initialFiles={files}
          heightClass="h-[680px]"
          onAutosave={(updated) => {
            apiFetch('/student/playground/save', {
              method: 'POST',
              body: JSON.stringify({
                question_id: null,
                title: 'Personal Scratchpad',
                files: updated,
              }),
            }).catch(() => {});
          }}
        />
      ) : (
        <div className="monolith-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-8 w-28 rounded-lg" />
          </div>
          <Skeleton className="h-[580px] w-full rounded-xl" />
        </div>
      )}
    </div>
  );
}
