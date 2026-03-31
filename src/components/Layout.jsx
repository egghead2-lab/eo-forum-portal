import NavBar from './NavBar'

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <NavBar />
      <main className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}
