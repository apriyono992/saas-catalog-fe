import { AppProviders } from '@/app/providers/app-providers'
import CmsApp from '@/app/cms-app'

function App() {
  return (
    <AppProviders>
      <CmsApp />
    </AppProviders>
  )
}

export default App
