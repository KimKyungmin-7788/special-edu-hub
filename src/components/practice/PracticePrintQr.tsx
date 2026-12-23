import { useEffect, useRef } from "react"
import QRCode from "qrcode"

/**
 * 사례 PDF 인쇄본 맨 위 오른쪽의 바로가기 QR. 올린 사례(주소가 있는 글)에만 쓴다.
 * QR 은 브라우저 안에서 그린다. 색은 ShareDialog 와 같이 흑/백 고정(인식률).
 */
export function PracticePrintQr({ practiceId }: { practiceId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const url = `${window.location.origin}/practices/${practiceId}`

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    QRCode.toCanvas(canvas, url, { width: 512, margin: 1, color: { dark: "#000000", light: "#ffffff" } })
      .then(() => {
        // qrcode 가 박는 인라인 크기를 지워 CSS 크기(size-24)를 쓴다
        canvas.style.removeProperty("width")
        canvas.style.removeProperty("height")
      })
      .catch(() => {})
  }, [url])

  return (
    <div className="mb-3 flex items-center justify-end gap-3">
      <div className="min-w-0 text-right">
        <p className="whitespace-nowrap text-sm font-semibold">자료 바로가기</p>
        <p className="break-all text-xs text-muted-foreground">{url}</p>
      </div>
      <canvas ref={canvasRef} className="size-24 shrink-0" />
    </div>
  )
}
