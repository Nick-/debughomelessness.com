import React from 'react'
import { Link } from 'react-router-dom'

export default function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/debug-homelessness.svg" alt="" width="52" height="26" />
      <span>Debug Homelessness<span aria-hidden="true">_</span></span>
    </Link>
  )
}
