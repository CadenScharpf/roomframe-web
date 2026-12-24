import { createFileRoute } from '@tanstack/react-router'
import { Guide, guideHead } from '../components/guide'
import { pages } from '../content.generated.json'

export const Route = createFileRoute('/docs/')({
  head: () => guideHead(pages[0]),
  component: () => <Guide page={pages[0]}/>,
})
