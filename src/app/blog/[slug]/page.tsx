import { notFound } from 'next/navigation'
import { CustomMDX } from '@/components/mdx'
import { formatDate, getBlogPosts } from '@/app/blog/utils'
import { baseUrl } from '@/app/sitemap'
import Image from 'next/image'
import { StoryShell, StoryTools } from '@/components/story/lazy'
import { getStoryEntry } from '@/lib/story/registry'
import { storyCss } from '@/lib/story/styles'

export async function generateStaticParams() {
  let posts = getBlogPosts()

  return posts.map((post) => ({
    slug: post.slug,
  }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  let post = getBlogPosts().find((post) => post.slug === slug)
  if (!post) {
    return
  }

  let {
    title,
    publishedAt: publishedTime,
    summary: description,
    image,
  } = post.metadata
  // Build-time OG image from ./og.png/route.tsx unless the post has a cover.
  const ogImage = image ? image : `/blog/${post.slug}/og.png`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime,
      url: `${baseUrl}/blog/${post.slug}`,
      images: [
        {
          url: ogImage,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  }
}

export default async function Blog({ params }) {
  const { slug } = await params
  let post = getBlogPosts().find((post) => post.slug === slug)

  if (!post) {
    notFound()
  }

  if (post.metadata.layout === 'story') {
    return <StoryPost post={post} />
  }

  return (
    <section>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.metadata.title,
            datePublished: post.metadata.publishedAt,
            dateModified: post.metadata.publishedAt,
            description: post.metadata.summary,
            image: post.metadata.image
              ? `${baseUrl}${post.metadata.image}`
              : `${baseUrl}/blog/${post.slug}/og.png`,
            url: `${baseUrl}/blog/${post.slug}`,
            author: {
              '@type': 'Person',
              name: 'My Portfolio',
            },
          }),
        }}
      />
      <div>
        <div className="mb-8">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase mb-3">
            {formatDate(post.metadata.publishedAt)}
          </p>
          <h1 className="text-3xl md:text-4xl md:leading-10 font-semibold tracking-tight leading-snug mb-4" style={{ fontFamily: 'var(--font-lora), Georgia, serif', color: 'hsl(var(--foreground))' }}>
            {post.metadata.title}
          </h1>
          <p className="max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-lora), Georgia, serif', color: 'hsl(var(--muted-foreground))', fontSize: '1.02rem', lineHeight: '1.7' }}>
            {post.metadata.summary}
          </p>
        </div>
        
        {post.metadata.image && (
          <div className="relative aspect-video overflow-hidden rounded-xl shadow-2xl mb-8">
            <Image
              src={post.metadata.image}
              alt={`${post.metadata.title} hero image`}
              fill
              sizes="(min-width: 768px) 640px, 100vw"
              priority
              quality={75}
              className="object-cover"
            />
          </div>
        )}
      </div>
      
      <article className={`prose mt-8${post.slug === 'craft' ? ' max-w-none' : ''}`}>
        <CustomMDX source={post.content} />
      </article>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Story layout (frontmatter `layout: story`). Same header as every post; the
// article gets the story shell (progress, map, wider figures).
// ---------------------------------------------------------------------------

function readingMinutes(source: string) {
  const prose = source
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[{}[\]()="'`]/g, ' ')
  const words = prose.split(/\s+/).filter((w) => /[a-z]/i.test(w)).length
  // Reading at about 220 words a minute, plus time for figures and questions.
  return Math.round(words / 220 + 8)
}

function StoryPost({ post }) {
  const { config, styles } = getStoryEntry(post.slug)
  return (
    <section>
      {/* React hoists this into <head>; only story pages carry it. */}
      <style href={`story-${post.slug}`} precedence="default">
        {storyCss(styles)}
      </style>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.metadata.title,
            datePublished: post.metadata.publishedAt,
            dateModified: post.metadata.publishedAt,
            description: post.metadata.summary,
            image: post.metadata.image
              ? `${baseUrl}${post.metadata.image}`
              : `${baseUrl}/blog/${post.slug}/og.png`,
            url: `${baseUrl}/blog/${post.slug}`,
            author: {
              '@type': 'Person',
              name: 'My Portfolio',
            },
          }),
        }}
      />
      <StoryShell config={config}>
        <div>
          <div className="mb-8">
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase mb-3">
              {formatDate(post.metadata.publishedAt)}
            </p>
            <h1 className="text-3xl md:text-4xl md:leading-10 font-semibold tracking-tight leading-snug mb-4" style={{ fontFamily: 'var(--font-lora), Georgia, serif', color: 'hsl(var(--foreground))' }}>
              {post.metadata.title}
            </h1>
            <p className="max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-lora), Georgia, serif', color: 'hsl(var(--muted-foreground))', fontSize: '1.02rem', lineHeight: '1.7' }}>
              {post.metadata.summary}
            </p>
            <StoryTools minutes={readingMinutes(post.content)} acts={config.skills.length} />
          </div>

          {post.metadata.image && (
            <div className="relative aspect-video overflow-hidden rounded-xl shadow-2xl mb-8">
              <Image
                src={post.metadata.image}
                alt={`${post.metadata.title} hero image`}
                fill
                sizes="(min-width: 768px) 640px, 100vw"
                priority
                quality={75}
                className="object-cover"
              />
            </div>
          )}
        </div>

        <article className="prose story mt-8">
          <CustomMDX source={post.content} story={post.slug} />
        </article>
      </StoryShell>
    </section>
  )
}
