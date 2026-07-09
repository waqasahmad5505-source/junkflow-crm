import React from 'react';
import { Card, CardContent } from '../../components/ui';
import { DocumentLibrary } from '../../components/documents/DocumentLibrary';

export default function Documents() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Documents</h1>
          <p className="text-neutral-400 mt-1">Manage files, estimates, photos, and contracts</p>
        </div>
      </div>
      <DocumentLibrary />
    </div>
  );
}
