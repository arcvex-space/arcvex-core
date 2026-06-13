import './globals.css'

export const metadata = {
  title: 'Arcvex',
  description: 'Plataforma modular open-source',
}

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body className="bg-[#09090b] text-[#e4e4e8] antialiased">
        {children}
      </body>
    </html>
  )
}
