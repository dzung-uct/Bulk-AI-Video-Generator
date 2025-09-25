
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Job, JobStatus, InputType, Model, AspectRatio } from './types';
import { generateVideo } from './services/geminiService';
import JobItem from './components/JobItem';

const MAX_CONCURRENT_JOBS = 4;
const RATE_LIMIT_COUNT = 4;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;

// Type guard for JSZip
declare const JSZip: any;

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });

function App() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isQueueActive, setIsQueueActive] = useState<boolean>(false);
  const [jobStartTimestamps, setJobStartTimestamps] = useState<number[]>([]);
  
  const processingJobIds = useMemo(() => new Set(
    jobs.filter(j => j.status === JobStatus.Processing).map(j => j.id)
  ), [jobs]);

  const handleAddJob = () => {
    const newJob: Job = {
      id: `job-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      prompt: '',
      inputType: InputType.Text,
      model: Model.Veo2,
      aspectRatio: AspectRatio.Landscape,
      outputCount: 1,
      status: JobStatus.Pending,
      progressMessage: 'Waiting in queue...'
    };
    setJobs(prev => [...prev, newJob]);
  };

  const handleUpdateJob = useCallback((id: string, updates: Partial<Job>) => {
    setJobs(prevJobs =>
      prevJobs.map(job => (job.id === id ? { ...job, ...updates } : job))
    );
  }, []);

  const handleRemoveJob = useCallback((id: string) => {
    setJobs(prevJobs => prevJobs.filter(job => job.id !== id));
  }, []);

  const handleRetryJob = useCallback((id: string) => {
    setJobs(prevJobs =>
      prevJobs.map(job =>
        job.id === id
          ? { ...job, status: JobStatus.Pending, error: undefined, progressMessage: 'Retrying...' }
          : job
      )
    );
    if (!isQueueActive) setIsQueueActive(true);
  }, [isQueueActive]);

  const processJob = useCallback(async (job: Job) => {
      let imageBase64: string | undefined;
      if (job.inputType === InputType.Image && job.imageFile) {
        try {
          handleUpdateJob(job.id, { progressMessage: 'Encoding image...' });
          imageBase64 = await fileToBase64(job.imageFile);
          handleUpdateJob(job.id, { imageBase64 });
        } catch (error) {
          handleUpdateJob(job.id, {
            status: JobStatus.Failed,
            error: 'Failed to read image file.',
            progressMessage: 'Error',
          });
          return;
        }
      }

      try {
        const onProgress = (message: string) => {
            handleUpdateJob(job.id, { progressMessage: message });
        };
        const updatedJob = { ...job, imageBase64 };
        const resultUrl = await generateVideo(updatedJob, onProgress);
        handleUpdateJob(job.id, { status: JobStatus.Success, resultUrl, progressMessage: 'Completed' });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        handleUpdateJob(job.id, { status: JobStatus.Failed, error: errorMessage, progressMessage: 'Error' });
      }
  }, [handleUpdateJob]);

  useEffect(() => {
    if (!isQueueActive) return;

    const pendingJobs = jobs.filter(j => j.status === JobStatus.Pending);
    if (pendingJobs.length === 0 && processingJobIds.size === 0) {
        setIsQueueActive(false);
        return;
    }

    const now = Date.now();
    const recentTimestamps = jobStartTimestamps.filter(ts => now - ts < RATE_LIMIT_WINDOW_MS);
    if (recentTimestamps.length !== jobStartTimestamps.length) {
        setJobStartTimestamps(recentTimestamps);
    }
    
    const canStartCount = Math.min(
        MAX_CONCURRENT_JOBS - processingJobIds.size,
        RATE_LIMIT_COUNT - recentTimestamps.length
    );

    if (canStartCount > 0) {
      const jobsToStart = pendingJobs.slice(0, canStartCount);
      if (jobsToStart.length > 0) {
        setJobStartTimestamps(prev => [...prev, ...Array(jobsToStart.length).fill(Date.now())]);
        jobsToStart.forEach(job => {
          handleUpdateJob(job.id, { status: JobStatus.Processing });
          processJob(job);
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs, isQueueActive, processJob]);

  const handleSubmitAll = () => {
    const hasPending = jobs.some(j => j.status === JobStatus.Pending);
    if(hasPending) setIsQueueActive(true);
  };
  
  const handleDownloadAll = async () => {
    const successfulJobs = jobs.filter(j => j.status === JobStatus.Success && j.resultUrl);
    if (successfulJobs.length === 0) {
        alert("No videos have been successfully generated to download.");
        return;
    }
    
    const zip = new JSZip();
    for(const job of successfulJobs) {
        try {
            const response = await fetch(job.resultUrl!);
            const blob = await response.blob();
            zip.file(`video_${job.id.substring(0,8)}.mp4`, blob);
        } catch (e) {
            console.error(`Failed to fetch video for job ${job.id}`, e);
        }
    }

    zip.generateAsync({type:"blob"}).then(function(content) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = "gemini_videos.zip";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });
  };

  const successfulJobCount = jobs.filter(j => j.status === JobStatus.Success).length;

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
            Gemini Bulk Video Generator
          </h1>
          <p className="mt-2 text-lg text-gray-400">Create stunning videos in batches with the power of AI.</p>
        </header>

        <div className="p-6 mb-8 bg-gray-800 border border-gray-700 rounded-lg shadow-xl">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
                <button
                  onClick={handleAddJob}
                  disabled={isQueueActive}
                  className="w-full sm:w-auto px-6 py-3 text-base font-semibold text-white bg-indigo-600 rounded-md shadow-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-900 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
                >
                  Add New Job
                </button>
                <div className="flex-grow"></div>
                 <button
                  onClick={handleDownloadAll}
                  disabled={successfulJobCount === 0}
                  className="w-full sm:w-auto px-6 py-3 text-base font-semibold text-white bg-green-600 rounded-md shadow-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 focus:ring-offset-gray-900 transition-colors disabled:bg-gray-600 disabled:opacity-50"
                >
                  Download All ({successfulJobCount})
                </button>
                <button
                  onClick={handleSubmitAll}
                  disabled={isQueueActive || jobs.length === 0}
                  className="w-full sm:w-auto px-6 py-3 text-base font-semibold text-white bg-purple-600 rounded-md shadow-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-gray-900 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
                >
                  {isQueueActive ? 'Processing...' : 'Submit All Jobs'}
                </button>
            </div>
        </div>

        <main>
          {jobs.length > 0 ? (
            <div className="space-y-4">
              {jobs.map(job => (
                <JobItem
                  key={job.id}
                  job={job}
                  onUpdate={handleUpdateJob}
                  onRemove={handleRemoveJob}
                  onRetry={handleRetryJob}
                  isQueueActive={isQueueActive}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 px-6 border-2 border-dashed border-gray-700 rounded-lg">
                <p className="text-gray-400">No jobs added yet.</p>
                <p className="text-gray-500 mt-2">Click "Add New Job" to get started!</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
