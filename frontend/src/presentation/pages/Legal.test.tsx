import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DmcaPage, PrivacyPage, TermsPage } from '@/presentation/pages/Legal'

describe('páginas legales', () => {
  it('Términos explica créditos y derechos del artista', () => {
    render(<TermsPage />)
    expect(
      screen.getByRole('heading', { name: 'Términos de servicio' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/créditos se devuelven/i)).toBeInTheDocument()
  })

  it('Privacidad declara que no vendemos datos personales', () => {
    render(<PrivacyPage />)
    expect(
      screen.getByRole('heading', { name: 'Política de privacidad' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/No vendemos datos personales/)).toBeInTheDocument()
  })

  it('DMCA describe el procedimiento de retiro y contranotificación', () => {
    render(<DmcaPage />)
    expect(
      screen.getByRole('heading', { name: 'Derechos de autor y DMCA' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/contranotificación/i).length).toBeGreaterThan(0)
  })
})
