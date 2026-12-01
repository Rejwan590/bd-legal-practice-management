import { renderSitemapXml } from '../landing/seo';

export const onRequestGet = async () => {
  return new Response(renderSitemapXml('https://lawyersechamber.app'), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
};
