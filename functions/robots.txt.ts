import { renderRobotsTxt } from '../landing/seo';

export const onRequestGet = async () => {
  return new Response(renderRobotsTxt('https://lawyersechamber.app'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
};
