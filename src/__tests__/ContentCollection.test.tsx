// @vitest-environment node
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
    CardItemRenderer,
    CompactItemRenderer,
    ContentCollection,
    ORBIT_COMPONENT_NAMES,
    ORBIT_INTERACTIVE_COMPONENT_NAMES,
    resolveCollectionItemRenderer,
    TeaserItemRenderer,
    type OrbitCollectionItem,
    type OrbitCollectionItemRendererProps,
    type OrbitResolvedCollection,
} from '../index';

const sampleItems: OrbitCollectionItem[] = [
    {
        id: '0195f3d1-0000-7000-8000-000000000001',
        content_type: 'article',
        display_mode: 'card',
        title: 'Advances in Heart Failure',
        slug: 'articles/cardiology/advances-heart-failure',
        excerpt: 'MLR-approved clinical summary.',
        published_at: '2026-12-01T09:00:00+00:00',
        taxonomies: [
            {
                vocabulary: 'therapeutic_area',
                term_id: '0195f3a0-0000-7000-8000-000000000001',
                slug: 'cardiology',
                name: 'Cardiology',
            },
        ],
        thumbnail: {
            dam_asset_id: '0195f3c0-7b1a-7000-8000-111122223333',
            alt_text: 'Ventricular diagram',
            stream_url: '/api/v1/dam/assets/0195f3c0-7b1a-7000-8000-111122223333/stream?locale=en-US&v=1',
        },
    },
    {
        id: '0195f3d1-0000-7000-8000-000000000002',
        content_type: 'article',
        display_mode: 'card',
        title: 'Second Clinical Brief',
        slug: 'articles/cardiology/second-brief',
        excerpt: 'Brief without image.',
        published_at: '2026-11-28T09:00:00+00:00',
        taxonomies: [],
        thumbnail: null,
    },
];

describe('resolveCollectionItemRenderer', () => {
    it('resolves canonical renderers and supports contentType:displayMode overrides', () => {
        expect(resolveCollectionItemRenderer('article', 'card')).toBe(CardItemRenderer);
        expect(resolveCollectionItemRenderer('article', 'teaser')).toBe(TeaserItemRenderer);
        expect(resolveCollectionItemRenderer('article', 'compact')).toBe(CompactItemRenderer);

        const CustomNewsCard: React.ComponentType<OrbitCollectionItemRendererProps> = ({ item }) => (
            <div data-custom-news-card="true">{item.title}</div>
        );
        const overrides = { 'news:card': CustomNewsCard };

        expect(resolveCollectionItemRenderer('news', 'card', overrides)).toBe(CustomNewsCard);
        expect(resolveCollectionItemRenderer('article', 'card', overrides)).toBe(CardItemRenderer);
    });
});

describe('ContentCollection', () => {
    it('is registered as a non-interactive core component in the registry', () => {
        expect(ORBIT_COMPONENT_NAMES).toContain('ContentCollection');
        expect(ORBIT_INTERACTIVE_COMPONENT_NAMES).not.toContain('ContentCollection');
    });

    it('renders card mode as a 3-column grid with thumbnails, taxonomies, excerpt, time, and resolved links', () => {
        const resolved: OrbitResolvedCollection = {
            content_type: 'article',
            display_mode: 'card',
            locale: 'en-US',
            items: sampleItems,
            pagination: { page: 1, per_page: 6, total_items: 2, total_pages: 1 },
        };

        const html = renderToStaticMarkup(
            <ContentCollection
                heading="Latest Articles"
                content_type="article"
                display_mode="card"
                columns={3}
                resolved_collection={resolved}
                resolveAssetUrl={(id) => `/media/${id}`}
                resolveLink={(href) => ({ href: href.replace('hub://', '/es/') })}
            />,
        );

        expect(html).toContain('data-orbit-block="ContentCollection"');
        expect(html).toContain('data-orbit-display-mode="card"');
        expect(html).toContain('data-orbit-columns="3"');
        expect(html).toContain('Latest Articles');
        expect(html).toContain('src="/media/0195f3c0-7b1a-7000-8000-111122223333"');
        expect(html).toContain('alt="Ventricular diagram"');
        expect(html).toContain('Cardiology');
        expect(html).toContain('MLR-approved clinical summary.');
        expect(html).toContain('dateTime="2026-12-01T09:00:00+00:00"');
        expect(html).toContain('href="/es/articles/cardiology/advances-heart-failure"');
        expect(html).toContain('Second Clinical Brief');
        // Second item has thumbnail: null, so only 1 <img> is rendered
        expect(html.match(/<img\b/g)?.length ?? 0).toBe(1);
    });

    it('renders teaser mode without any images even when thumbnail is present', () => {
        const resolved: OrbitResolvedCollection = {
            content_type: 'blog_post',
            display_mode: 'teaser',
            locale: 'en-US',
            items: sampleItems,
            pagination: { page: 1, per_page: 10, total_items: 2, total_pages: 1 },
        };

        const html = renderToStaticMarkup(
            <ContentCollection
                content_type="blog_post"
                display_mode="teaser"
                resolved_collection={resolved}
            />,
        );

        expect(html).toContain('data-orbit-display-mode="teaser"');
        expect(html).toContain('<h3');
        expect(html).toContain('MLR-approved clinical summary.');
        expect(html).not.toContain('<img');
    });

    it('renders compact mode as a semantic ul without excerpts, images, or pagination', () => {
        const resolved: OrbitResolvedCollection = {
            content_type: 'news',
            display_mode: 'compact',
            locale: 'en-US',
            items: sampleItems,
            pagination: { page: 1, per_page: 5, total_items: 15, total_pages: 3 },
        };

        const html = renderToStaticMarkup(
            <ContentCollection
                content_type="news"
                display_mode="compact"
                show_pagination={true}
                pagination_base_href="/news"
                resolved_collection={resolved}
            />,
        );

        expect(html).toContain('data-orbit-display-mode="compact"');
        expect(html).toContain('<ul');
        expect(html).toContain('<li');
        expect(html).toContain('Advances in Heart Failure');
        expect(html).not.toContain('MLR-approved clinical summary.');
        expect(html).not.toContain('<img');
        expect(html).not.toContain('aria-label="Pagination"');
    });

    it('renders accessible pagination when show_pagination is true and mode is not compact', () => {
        const resolved: OrbitResolvedCollection = {
            content_type: 'news',
            display_mode: 'teaser',
            locale: 'es-ES',
            items: sampleItems,
            pagination: { page: 2, per_page: 10, total_items: 25, total_pages: 3 },
        };

        const html = renderToStaticMarkup(
            <ContentCollection
                content_type="news"
                display_mode="teaser"
                show_pagination={true}
                pagination_base_href="/noticias?category=corp"
                resolved_collection={resolved}
            />,
        );

        expect(html).toContain('aria-label="Pagination"');
        expect(html).toContain('href="/noticias?category=corp"');
        expect(html).toContain('aria-current="page"');
        expect(html).toContain('href="/noticias?category=corp&amp;page=3"');
    });

    it('renders deterministic placeholder items in editorMode when resolved_collection is undefined and empty_text when items is empty', () => {
        const editorHtml = renderToStaticMarkup(
            <ContentCollection
                heading="Editor Preview"
                content_type="article"
                display_mode="card"
                editorMode={true}
                resolveLink={() => ({ href: 'https://should-not-navigate.example' })}
            />,
        );

        expect(editorHtml).toContain('Editor Preview');
        expect(editorHtml).toContain('href="#editor-collection-item"');
        expect(editorHtml).not.toContain('https://should-not-navigate.example');

        const emptyHtml = renderToStaticMarkup(
            <ContentCollection
                content_type="article"
                display_mode="card"
                empty_text="No published items match this filter yet."
                resolved_collection={{
                    content_type: 'article',
                    display_mode: 'card',
                    locale: 'en-US',
                    items: [],
                    pagination: { page: 1, per_page: 6, total_items: 0, total_pages: 0 },
                }}
            />,
        );

        expect(emptyHtml).toContain('No published items match this filter yet.');
    });
});
