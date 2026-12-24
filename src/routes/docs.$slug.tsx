import { createFileRoute, notFound } from '@tanstack/react-router'
import { Guide, guideHead } from '../components/guide'
import { pages } from '../content.generated.json'

export const Route = createFileRoute('/docs/$slug')({
  loader: ({ params }) => {
    const index = pages.findIndex(page => page.slug === params.slug)
    if (index <= 0) throw notFound()
    return index
  },
  head: ({ loaderData }) => guideHead(pages[loaderData ?? 0]),
  component: () => <Guide page={pages[Route.useLoaderData()]}/>,
})
