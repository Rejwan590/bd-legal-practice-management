import { proxyToWorker } from '../_utils/proxy';

export const onRequest = async (context: { request: Request }) => {
  return proxyToWorker(context.request);
};
