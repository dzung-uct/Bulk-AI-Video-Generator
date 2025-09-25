
import React, { useCallback } from 'react';
import { Job, JobStatus, InputType, Model, AspectRatio } from '../types';

interface JobItemProps {
  job: Job;
  onUpdate: (id: string, updates: Partial<Job>) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  isQueueActive: boolean;
}

const icon_x = (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
  </svg>
);

const icon_retry = (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 11.664 0l3.181-3.183m-4.991-2.691V5.25a3.375 3.375 0 0 0-3.375-3.375H8.25a3.375 3.375 0 0 0-3.375 3.375v3.192m13.156 6.153-3.181-3.183a8.25 8.25 0 0 1-11.664 0l-3.181 3.183" />
  </svg>
);

const icon_download = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
);


const JobItem: React.FC<JobItemProps> = ({ job, onUpdate, onRemove, onRetry, isQueueActive }) => {
  const isLocked = job.status !== JobStatus.Pending || isQueueActive;

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      onUpdate(job.id, { imageFile: file });
    }
  }, [job.id, onUpdate]);

  const handleDownload = () => {
      if(job.resultUrl) {
        const a = document.createElement('a');
        a.href = job.resultUrl;
        a.download = `video_${job.id.substring(0,8)}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
  };

  const statusBadge = () => {
    switch (job.status) {
      case JobStatus.Pending:
        return <span className="px-2 py-1 text-xs font-medium text-gray-200 bg-gray-600 rounded-full">Pending</span>;
      case JobStatus.Processing:
        return <span className="flex items-center px-2 py-1 text-xs font-medium text-blue-200 bg-blue-900 rounded-full">
            <svg className="w-4 h-4 mr-1 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Processing
        </span>;
      case JobStatus.Success:
        return <span className="px-2 py-1 text-xs font-medium text-green-200 bg-green-900 rounded-full">Success</span>;
      case JobStatus.Failed:
        return <span className="px-2 py-1 text-xs font-medium text-red-200 bg-red-900 rounded-full">Failed</span>;
    }
  };

  return (
    <div className="p-4 bg-gray-800 border border-gray-700 rounded-lg shadow-md transition-all duration-300">
      <div className="flex flex-col md:flex-row md:items-start gap-4">
        <div className="flex-grow space-y-3">
          {/* Prompt */}
          <textarea
            value={job.prompt}
            onChange={(e) => onUpdate(job.id, { prompt: e.target.value })}
            placeholder="Enter video prompt..."
            rows={2}
            className="w-full px-3 py-2 text-sm bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isLocked}
          />

          {/* Configuration Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <select
              value={job.inputType}
              onChange={(e) => onUpdate(job.id, { inputType: e.target.value as InputType })}
              className="w-full px-2 py-2 text-xs bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50"
              disabled={isLocked}
            >
              {Object.values(InputType).map(it => <option key={it} value={it}>{it.charAt(0).toUpperCase() + it.slice(1)}</option>)}
            </select>
            <select
              value={job.model}
              onChange={(e) => onUpdate(job.id, { model: e.target.value as Model })}
              className="w-full px-2 py-2 text-xs bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50"
              disabled={isLocked}
            >
              <option value={Model.Veo2}>Veo 2.0</option>
            </select>
            <select
              value={job.aspectRatio}
              onChange={(e) => onUpdate(job.id, { aspectRatio: e.target.value as AspectRatio })}
              className="w-full px-2 py-2 text-xs bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50"
              disabled={isLocked}
            >
              {Object.values(AspectRatio).map(ar => <option key={ar} value={ar}>{ar}</option>)}
            </select>
            <input
              type="number"
              value={job.outputCount}
              onChange={(e) => onUpdate(job.id, { outputCount: Math.max(1, parseInt(e.target.value) || 1) })}
              min="1"
              className="w-full px-2 py-2 text-xs bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50"
              disabled={isLocked}
            />
          </div>

          {/* Image Upload */}
          {job.inputType === InputType.Image && (
            <div>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-xs text-gray-400 file:mr-4 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLocked}
              />
              {job.imageFile && <p className="mt-1 text-xs text-gray-400">Selected: {job.imageFile.name}</p>}
            </div>
          )}
        </div>

        {/* Status and Actions */}
        <div className="flex-shrink-0 w-full md:w-48 space-y-2">
            <div className="flex items-center justify-between">
                <div className="font-bold text-sm">Status</div>
                {statusBadge()}
            </div>
            {job.status === JobStatus.Processing && <p className="text-xs text-center text-gray-400 break-words">{job.progressMessage}</p>}
            {job.status === JobStatus.Failed && <p className="text-xs text-center text-red-400 break-words">{job.error}</p>}

            {job.status === JobStatus.Success && job.resultUrl && (
                <div className='space-y-2'>
                    <video controls src={job.resultUrl} className="w-full rounded-md" />
                    <button onClick={handleDownload} className="w-full flex justify-center items-center gap-2 px-3 py-2 text-xs font-medium text-center text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 focus:ring-offset-gray-900">
                        {icon_download} Download
                    </button>
                </div>
            )}
            
            {job.status === JobStatus.Failed && (
                 <button onClick={() => onRetry(job.id)} className="w-full flex justify-center items-center gap-2 px-3 py-2 text-xs font-medium text-center text-white bg-yellow-600 rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 focus:ring-offset-gray-900">
                    {icon_retry} Retry
                </button>
            )}
            
            {job.status === JobStatus.Pending && !isQueueActive && (
                <button onClick={() => onRemove(job.id)} className="w-full flex justify-center items-center gap-2 px-3 py-2 text-xs font-medium text-center text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-gray-900">
                    {icon_x} Remove
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default JobItem;
