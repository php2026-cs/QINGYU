import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js'
import { GIFEncoder, quantize, applyPalette } from 'gifenc'
export async function saveFile(type, name, mesh, view, draw) {
  let data
  const copy = mesh.clone()
  copy.rotation.set(0, 0, 0)
  copy.updateMatrixWorld()
  if (type === 'GLB')
    data = await new GLTFExporter().parseAsync(copy, { binary: true })
  if (type === 'OBJ') data = new OBJExporter().parse(copy)
  if (type === 'STL') data = new STLExporter().parse(copy, { binary: true })
  if (type === 'PNG') {
    draw()
    data = await new Promise((resolve) => view.toBlob(resolve))
  }
  if (type === 'GIF') {
    const gif = GIFEncoder(),
      canvas = document.createElement('canvas'),
      angle = mesh.rotation.y
    canvas.width = 360
    canvas.height = Math.round((360 * view.height) / view.width)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    try {
      for (let i = 0; i < 32; i++) {
        mesh.rotation.y = angle + (2 * Math.PI * i) / 32
        draw()
        ctx.drawImage(view, 0, 0, canvas.width, canvas.height)
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const palette = quantize(data, 128)
        gif.writeFrame(
          applyPalette(data, palette),
          canvas.width,
          canvas.height,
          { palette, delay: 100 },
        )
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
      gif.finish()
      data = gif.bytes()
    } finally {
      mesh.rotation.y = angle
      draw()
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data]))
  a.download = name + '.' + type.toLowerCase()
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
