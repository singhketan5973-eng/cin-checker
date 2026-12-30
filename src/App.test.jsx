import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import App from './App'

describe('App component', () => {
  it('renders successfully', () => {
    const { container } = render(<App />)

    expect(container.firstChild).not.toBeNull()
  })
})