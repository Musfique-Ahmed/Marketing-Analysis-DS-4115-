// Reads the words in a picture with macOS's built-in text reader. Nothing leaves the Mac.
// Prints JSON: [{text, x, y, w, h}] with positions from 0 to 1, measured from the top left.
import Foundation
import ImageIO
import Vision

guard CommandLine.arguments.count > 1,
      let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: CommandLine.arguments[1]) as CFURL, nil),
      let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { print("null"); exit(1) }
let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.usesLanguageCorrection = true
try VNImageRequestHandler(cgImage: image).perform([request])
let found: [[String: Any]] = (request.results ?? []).compactMap { r in
    guard let best = r.topCandidates(1).first, best.confidence > 0.3 else { return nil }
    let b = r.boundingBox
    return ["text": best.string, "x": b.minX, "y": 1 - b.maxY, "w": b.width, "h": b.height]
}
print(String(data: try JSONSerialization.data(withJSONObject: found), encoding: .utf8)!)
