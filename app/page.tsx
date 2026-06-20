import { redirect } from 'next/navigation'

// Root path redirects to /dashboard.
// Middleware will redirect unauthenticated users to /login.
export default function HomePage() {
  redirect('/dashboard')
}
