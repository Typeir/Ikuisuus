/**
 * @fileoverview Raw markdown renderer for library pages.
 * @module modules/library/presentation/MdRawPage/MdRawPage
 * @author Typeir
 * @version 1.0.0
 * @since 2026-01-17
 */
import { renderMarkdownToHtml } from '@/lib/md/renderMarkdownToHtml';
import matter from 'gray-matter';
import styles from '../LibraryArticle/LibraryArticle.module.scss';

/**
 * Renders a raw Markdown page as static HTML.
 *
 * @param {object} params - The render parameters.
 * @param {string} params.slugPath - The content slug (joined path).
 * @param {string} params.rawContent - The raw Markdown file content.
 * @returns {Promise<JSX.Element>} - The rendered HTML page.
 */
export const MdRawPage = async ({
  slugPath,
  rawContent,
}: {
  slugPath: string;
  rawContent: string;
}) => {
  const { content, data } = matter(rawContent);
  const htmlContent = await renderMarkdownToHtml(content);

  return (
    <div className={`prose ${styles.frame}`}>
      <h1 className={styles.fallbackTitle}>
        {data.title ?? slugPath}
      </h1>
      <article
        className={styles.markdown}
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
    </div>
  );
};
