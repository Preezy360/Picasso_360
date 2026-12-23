import {json} from '@shopify/remix-oxygen';

const FINANCE_NEWS_URL =
  'https://news.google.com/rss/search?q=when%3A1d%20(Bitcoin%20OR%20cryptocurrency%20OR%20markets)&hl=en-US&gl=US&ceid=US%3Aen';

function decodeXml(value = '') {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

function getTagContent(item, tag) {
  const match = item.match(
    new RegExp(`<${tag}(?:[^>]*)>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, 'i'),
  );
  return decodeXml(match?.[1]?.trim() ?? '');
}

export async function loader() {
  try {
    const response = await fetch(FINANCE_NEWS_URL);
    if (!response.ok) {
      throw new Error(`Finance news request failed with status ${response.status}`);
    }

    const xml = await response.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)]
      .map((match) => match[1])
      .slice(0, 20)
      .map((item) => ({
        title: getTagContent(item, 'title'),
        link: getTagContent(item, 'link'),
        publishedAt: getTagContent(item, 'pubDate'),
      }))
      .filter(({title, link}) => title && link);

    return json(
      {articles: items, fetchedAt: Date.now(), error: null},
      {headers: {'Cache-Control': 'public, max-age=300, s-maxage=300'}},
    );
  } catch (error) {
    console.error('Finance news unavailable:', error);
    return json(
      {
        articles: [],
        fetchedAt: null,
        error: 'Finance news is unavailable. Try refreshing in a moment.',
      },
      {headers: {'Cache-Control': 'no-store'}},
    );
  }
}

export default function FinanceNewsApiRoute() {
  return null;
}
