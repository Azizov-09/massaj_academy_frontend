export type UploadLifecycleStage =
  'IDLE' | 'UPLOADING' | 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED' | 'CANCELLED';

export {
  cancelMediaUploadApi,
  completeMediaUploadApi,
  getMediaStatusApi,
  getSignedUploadPartApi,
  initiateMediaUploadApi,
  retryMediaProcessingApi,
  uploadChunkToSignedUrl,
  type CompleteMediaUploadResponse,
  type InitiateMediaUploadResponse,
  type MediaAssetStatusResponse,
  type SignedUploadPartResponse,
} from '@/shared/api/media-upload';
