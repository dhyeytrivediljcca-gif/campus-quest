import React from 'react';
import { ClassroomAdminEditor } from '@/components/admin/ClassroomAdminEditor';

export const AdminClassroomsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-cream">
          Classroom Management &amp; Clue Placement
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-cream/65">
          Manage Class 15, Class 16, and Class 17 interiors (4 rows × 12 benches = 48 benches each)
          and assign physical clue bench positions.
        </p>
      </div>

      <ClassroomAdminEditor />
    </div>
  );
};
