import React from 'react';
import { LabAdminEditor } from '@/components/admin/LabAdminEditor';

export const AdminLabsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-cream">
          Indoor Lab &amp; Clue Placement
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-cream/65">
          Configure Lab 18 &amp; Lab 19 rows, workstation counts, and physical clue chit positions
          with live student-view preview.
        </p>
      </div>

      <LabAdminEditor />
    </div>
  );
};
