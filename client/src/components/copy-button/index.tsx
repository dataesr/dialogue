import { useEffect, useRef, useState } from "react"

import { Button } from "@dataesr/dsfr-plus"
import type { DSFRColors } from "@dataesr/dsfr-plus"
import { CopyToClipboard } from "react-copy-to-clipboard"

export default function CopyButton({ color = "blue-cumulus", text }: { color?: DSFRColors; text: string }) {
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  function onCopy(_text: string, copySucceeded: boolean) {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }

    if (!copySucceeded) {
      setCopied(false)
      console.error("Impossible de copier le texte dans le presse-papiers.")
      return
    }

    setCopied(true)
    timeoutRef.current = setTimeout(() => {
      setCopied(false)
      timeoutRef.current = null
    }, 1000)
  }

  return (
    <CopyToClipboard text={text} onCopy={onCopy}>
      <Button aria-label={copied ? "Code copié" : "Copier le code"} color={color} icon={copied ? "success-line" : "clipboard-fill"} size="sm" type="button" variant="text" />
    </CopyToClipboard>
  )
}
