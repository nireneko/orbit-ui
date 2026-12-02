import React from 'react';
import { resolveDamAssetUrl } from '../../internal/dam';
import type { OrbitComponentContextProps } from '../../types';

export type OrbitContentDisplayMode = 'card' | 'teaser' | 'compact';

export interface OrbitCollectionThumbnail {
    dam_asset_id: string;
    alt_text: string;
    stream_url?: string | null;
}

export interface OrbitCollectionTaxonomyBadge {
    vocabulary: string;
    term_id?: string;
    slug: string;
    name: string;
}

export interface OrbitCollectionItem {
    id: string;
    content_type?: string;
    display_mode?: OrbitContentDisplayMode;
    title: string;
    slug: string;
    excerpt?: string | null;
    published_at?: string | null;
    taxonomies?: OrbitCollectionTaxonomyBadge[];
    thumbnail?: OrbitCollectionThumbnail | null;
}

export interface OrbitCollectionPagination {
    page: number;
    per_page: number;
    total_items: number;
    total_pages: number;
}

export interface OrbitResolvedCollection {
    content_type: string;
    display_mode: OrbitContentDisplayMode;
    locale: string;
    items: OrbitCollectionItem[];
    pagination: OrbitCollectionPagination;
}

export interface OrbitCollectionItemRendererProps {
    item: OrbitCollectionItem;
    editorMode?: boolean;
    resolveAssetUrl?: (damAssetId: string) => string;
    resolveLink?: OrbitComponentContextProps['resolveLink'];
}

function buildItemLinkProps(
    slug: string,
    editorMode?: boolean,
    resolveLink?: OrbitComponentContextProps['resolveLink'],
): { href: string; target?: string; rel?: string } {
    if (editorMode) {
        return { href: '#editor-collection-item' };
    }

    const rawHref = `hub://${slug.replace(/^\/+/, '')}`;
    if (typeof resolveLink === 'function') {
        return resolveLink(rawHref);
    }

    return { href: `/${slug.replace(/^\/+/, '')}` };
}

function formatPublishedDate(publishedAt?: string | null): string | null {
    if (!publishedAt) {
        return null;
    }

    const parsed = new Date(publishedAt);
    if (Number.isNaN(parsed.getTime())) {
        return publishedAt;
    }

    return parsed.toISOString().slice(0, 10);
}

function renderTaxonomyBadges(taxonomies?: OrbitCollectionTaxonomyBadge[]): React.ReactNode {
    if (!taxonomies || taxonomies.length === 0) {
        return null;
    }

    return (
        <ul className="orbit-content-collection__taxonomies">
            {taxonomies.map((badge) => (
                <li
                    key={`${badge.vocabulary}:${badge.slug}`}
                    className="orbit-content-collection__badge"
                >
                    {badge.name}
                </li>
            ))}
        </ul>
    );
}

export const CardItemRenderer: React.FC<OrbitCollectionItemRendererProps> = ({
    item,
    editorMode,
    resolveAssetUrl,
    resolveLink,
}) => {
    const linkProps = buildItemLinkProps(item.slug, editorMode, resolveLink);
    const formattedDate = formatPublishedDate(item.published_at);
    const thumbnailUrl = item.thumbnail
        ? resolveDamAssetUrl(item.thumbnail.dam_asset_id, resolveAssetUrl)
        : null;

    return (
        <article className="orbit-content-collection__card">
            {thumbnailUrl && item.thumbnail && (
                <div className="orbit-content-collection__media">
                    <img
                        src={thumbnailUrl}
                        alt={item.thumbnail.alt_text}
                        className="orbit-content-collection__image"
                        loading="lazy"
                    />
                </div>
            )}
            <div className="orbit-content-collection__card-body">
                {renderTaxonomyBadges(item.taxonomies)}
                <h3 className="orbit-content-collection__item-title">
                    <a
                        href={linkProps.href}
                        target={linkProps.target}
                        rel={linkProps.rel}
                        className="orbit-content-collection__link"
                    >
                        {item.title}
                    </a>
                </h3>
                {item.excerpt && (
                    <p className="orbit-content-collection__excerpt">{item.excerpt}</p>
                )}
                {formattedDate && item.published_at && (
                    <time
                        dateTime={item.published_at}
                        className="orbit-content-collection__date"
                    >
                        {formattedDate}
                    </time>
                )}
            </div>
        </article>
    );
};

export const TeaserItemRenderer: React.FC<OrbitCollectionItemRendererProps> = ({
    item,
    editorMode,
    resolveLink,
}) => {
    const linkProps = buildItemLinkProps(item.slug, editorMode, resolveLink);
    const formattedDate = formatPublishedDate(item.published_at);

    return (
        <article className="orbit-content-collection__teaser">
            <div className="orbit-content-collection__meta">
                {formattedDate && item.published_at && (
                    <time
                        dateTime={item.published_at}
                        className="orbit-content-collection__date"
                    >
                        {formattedDate}
                    </time>
                )}
                {renderTaxonomyBadges(item.taxonomies)}
            </div>
            <h3 className="orbit-content-collection__item-title">
                <a
                    href={linkProps.href}
                    target={linkProps.target}
                    rel={linkProps.rel}
                    className="orbit-content-collection__link"
                >
                    {item.title}
                </a>
            </h3>
            {item.excerpt && (
                <p className="orbit-content-collection__excerpt">{item.excerpt}</p>
            )}
        </article>
    );
};

export const CompactItemRenderer: React.FC<OrbitCollectionItemRendererProps> = ({
    item,
    editorMode,
    resolveLink,
}) => {
    const linkProps = buildItemLinkProps(item.slug, editorMode, resolveLink);
    const formattedDate = formatPublishedDate(item.published_at);

    return (
        <li className="orbit-content-collection__compact-item">
            <a
                href={linkProps.href}
                target={linkProps.target}
                rel={linkProps.rel}
                className="orbit-content-collection__link"
            >
                {item.title}
            </a>
            {formattedDate && item.published_at && (
                <time
                    dateTime={item.published_at}
                    className="orbit-content-collection__date"
                >
                    {formattedDate}
                </time>
            )}
        </li>
    );
};

const CANONICAL_ITEM_RENDERERS: Record<
    OrbitContentDisplayMode,
    React.ComponentType<OrbitCollectionItemRendererProps>
> = {
    card: CardItemRenderer,
    teaser: TeaserItemRenderer,
    compact: CompactItemRenderer,
};

/**
 * Resolves an item renderer using Drupal-style `(contentType, displayMode)` specificity
 * before falling back to the canonical display-mode renderer.
 */
export function resolveCollectionItemRenderer(
    contentType: string,
    displayMode: OrbitContentDisplayMode,
    overrides?: Record<string, React.ComponentType<OrbitCollectionItemRendererProps>>,
): React.ComponentType<OrbitCollectionItemRendererProps> {
    const key = `${contentType}:${displayMode}`;
    if (overrides && overrides[key]) {
        return overrides[key];
    }

    return CANONICAL_ITEM_RENDERERS[displayMode] ?? TeaserItemRenderer;
}
