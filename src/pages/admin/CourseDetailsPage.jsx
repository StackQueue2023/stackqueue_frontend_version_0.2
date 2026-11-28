import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminResourceManagement from './AdminResourceManagement';

export default function AdminCourseDetailsPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <AdminResourceManagement
        fixedType="course"
        embedded={true}
        initialCourseId={courseId}
        onBackToCourses={() => navigate('/admin/domain-management')}
      />
    </div>
  );
}
