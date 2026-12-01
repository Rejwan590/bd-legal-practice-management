import { onRequestGet as onLandingRequestGet } from './landing';

export const onRequestGet = async (context: {
  request: Request;
  next: () => Promise<Response>;
}) => {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();

  if (host === 'lawyersechamber.app' || host === 'www.lawyersechamber.app') {
    return onLandingRequestGet(context);
  }

  return context.next();
};
