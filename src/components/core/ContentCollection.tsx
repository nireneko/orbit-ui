import React from 'react';
import { isRenderableContent } from '../../internal/content';
import type { OrbitComponentContextProps } from '../../types';
import {
    type OrbitCollectionItem,
    type OrbitCollectionItemRendererProps,
    type OrbitContentDisplayMode,
    type OrbitResolvedCollection,
    resolveCollectionItemRenderer,
} from '../collection/displayModes';

export interface ContentCollectionComponentProps extends OrbitComponentContextProps {
    heading?: React.ReactNode;
    content_type?: string;
    display_mode?: OrbitContentDisplayMode | string;
    columns?: 2 | 3 | number;
    terms?: string[];
    sort?: 'published_at_desc' | 'published_at_asc' | 'title_asc' | string;
    per_page?: number;
    show_pagination?: boolean;
    exclude_current_page?: boolean;
    empty_text?: string;
    resolved_collection?: OrbitResolvedCollection;
    pagination_base_href?: string;
    item_renderer_overrides?: Record<string, React.ComponentType<OrbitCollectionItemRendererProps>>;
}

const DISPLAY_MODES: readonly OrbitContentDisplayMode[] = ['card', 'teaser', 'compact'];

function normalizeDisplayMode(mode?: string): OrbitContentDisplayMode {
    if (mode && (DISPLAY_MODES as readonly string[]).includes(mode)) {
        return mode as OrbitContentDisplayMode;
    }

    return 'card';
}

function buildPageHref(baseHref: string, page: number): string {
    const [pathPart = '', queryPart = ''] = baseHref.split('?', 2);
    const params = new URLSearchParams(queryPart);
    if (page <= 1) {
        params.delete('page');
    } else {
        params.set('page', String(page));
    }

    const qs = params.toString();
    return qs !== '' ? `${pathPart}?${qs}` : pathPart;
}

function buildEditorPlaceholderItems(
    contentType: string,
    displayMode: OrbitContentDisplayMode,
): OrbitCollectionItem[] {
    return [1, 2, 3].map((index) => ({
        id: `editor-preview-${index}`,
        content_type: contentType,
        display_mode: displayMode,
        title: `Sample ${contentType.replace(/_/g, ' ')} item ${index}`,
        slug: `${contentType}/sample-item-${index}`,
        excerpt:
            displayMode === 'compact'
                ? null
                : 'Preview summary shown inside Puck Studio while collection items load.',
        published_at: '2026-12-01T09:00:00+00:00',
        taxonomies:
            displayMode === 'compact'
                ? []
                : [{ vocabulary: 'category', slug: 'featured', name: 'Featured' }],
        thumbnail: null,
    }));
}

export function ContentCollection({
    heading,
    content_type = 'article',
    display_mode = 'card',
    columns = 3,
    show_pagination = false,
    empty_text = 'No published items match this filter yet.',
    resolved_collection,
    pagination_base_href = '',
    item_renderer_overrides,
    editorMode,
    resolveAssetUrl,
    resolveLink,
}: ContentCollectionComponentProps): React.ReactElement {
    const effectiveMode = normalizeDisplayMode(resolved_collection?.display_mode ?? display_mode);
    const effectiveType = resolved_collection?.content_type ?? content_type;
    const safeColumns = columns === 2 ? 2 : 3;

    const items = resolved_collection
        ? resolved_collection.items
        : editorMode
            ? buildEditorPlaceholderItems(effectiveType, effectiveMode)
            : [];

    const ItemRenderer = resolveCollectionItemRenderer(
        effectiveType,
        effectiveMode,
        item_renderer_overrides,
    );

    const pagination = resolved_collection?.pagination;
    const shouldShowPagination =
        Boolean(show_pagination) &&
        effectiveMode !== 'compact' &&
        pagination !== undefined &&
        pagination.total_pages > 1;

    return (
        <section
            className="orbit-content-collection"
            data-orbit-block="ContentCollection"
            data-orbit-display-mode={effectiveMode}
            data-orbit-columns={effectiveMode === 'card' ? String(safeColumns) : undefined}
        >
            <div className="orbit-content-collection__inner">
                {isRenderableContent(heading) && (
                    <h2 className="orbit-content-collection__heading">{heading}</h2>
                )}

                {items.length === 0 ? (
                    <p className="orbit-content-collection__empty">{empty_text}</p>
                ) : effectiveMode === 'compact' ? (
                    <ul className="orbit-content-collection__compact-list">
                        {items.map((item) => (
                            <ItemRenderer
                                key={item.id}
                                item={item}
                                editorMode={editorMode}
                                resolveAssetUrl={resolveAssetUrl}
                                resolveLink={resolveLink}
                            />
                        ))}
                    </ul>
                ) : (
                    <div
                        className={
                            effectiveMode === 'card'
                                ? `orbit-content-collection__grid orbit-content-collection__grid--cols-${safeColumns}`
                                : 'orbit-content-collection__teaser-list'
                        }
                    >
                        {items.map((item) => (
                            <ItemRenderer
                                key={item.id}
                                item={item}
                                editorMode={editorMode}
                                resolveAssetUrl={resolveAssetUrl}
                                resolveLink={resolveLink}
                            />
                        ))}
                    </div>
                )}

                {shouldShowPagination && pagination && (
                    <nav aria-label="Pagination" className="orbit-content-collection__pagination">
                        {pagination.page > 1 && (
                            <a
                                href={
                                    editorMode
                                        ? '#editor-pagination-prev'
                                        : buildPageHref(pagination_base_href, pagination.page - 1)
                                }
                                className="orbit-content-collection__page-link"
                            >
                                Previous
                            </a>
                        )}
                        {Array.from({ length: pagination.total_pages }, (_, idx) => idx + 1).map(
                            (pageNumber) => (
                                <a
                                    key={pageNumber}
                                    href={
                                        editorMode
                                            ? `#editor-pagination-${pageNumber}`
                                            : buildPageHref(pagination_base_href, pageNumber)
                                    }
                                    aria-current={
                                        pageNumber === pagination.page ? 'page' : undefined
                                    }
                                    className="orbit-content-collection__page-link"
                                >
                                    {pageNumber}
                                </a>
                            ),
                        )}
                        {pagination.page < pagination.total_pages && (
                            <a
                                href={
                                    editorMode
                                        ? '#editor-pagination-next'
                                        : buildPageHref(pagination_base_href, pagination.page + 1)
                                }
                                className="orbit-content-collection__page-link"
                            >
                                Next
                            </a>
                        )}
                    </nav>
                )}
            </div>
        </section>
    );
}
