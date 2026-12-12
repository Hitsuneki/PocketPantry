import { createContext, useContext } from 'react'

export const BgmContext = createContext(null)

export function useBgm() {
  const context = useContext(BgmContext)
  if (!context) throw new Error('useBgm must be used within a BgmProvider')
  return context
}
