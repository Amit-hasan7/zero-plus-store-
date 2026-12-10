import { useEffect, useState } from 'react'
import { getProducts } from './api'
export function useProducts() {
  const [products, setProducts] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { getProducts().then(setProducts).catch((e) => setError(e.message)) }, [])
  return { products, error }
}
