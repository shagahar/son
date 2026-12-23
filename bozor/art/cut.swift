import Vision; import CoreImage; import AppKit
// cut in.png out.png : вырезает предмет и обрезает по краям
let a = CommandLine.arguments, ctx = CIContext()
for k in stride(from: 1, to: a.count - 1, by: 2) {
  let img = CIImage(contentsOf: URL(fileURLWithPath: a[k]))!, h = VNImageRequestHandler(ciImage: img), r = VNGenerateForegroundInstanceMaskRequest()
  try h.perform([r]); guard let o = r.results?.first else { print("нет предмета", a[k]); continue }
  let buf = try o.generateMaskedImage(ofInstances: o.allInstances, from: h, croppedToInstancesExtent: true), c = CIImage(cvPixelBuffer: buf)
  try ctx.writePNGRepresentation(of: c, to: URL(fileURLWithPath: a[k + 1]), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
  print(a[k + 1], Int(c.extent.width), Int(c.extent.height), o.allInstances.count)
}
