import Foundation
import NaturalLanguage

// Strictly local. Only the built-in English embedding, without asset requests.
guard let model = NLEmbedding.sentenceEmbedding(for: .english) else { exit(1) }
while let line = readLine() {
    guard let data = line.data(using: .utf8),
          let text = try? JSONDecoder().decode(String.self, from: data) else { break }
    var total = [Double](repeating: 0, count: model.dimension)
    let tokenizer = NLTokenizer(unit: .sentence)
    tokenizer.string = text
    tokenizer.enumerateTokens(in: text.startIndex..<text.endIndex) { range, _ in
        if let v = model.vector(for: String(text[range])) {
            for i in v.indices { total[i] += v[i] }
        }
        return true
    }
    let norm = sqrt(total.reduce(0) { $0 + $1 * $1 })
    let vector = norm == 0 ? [] : total.map { ($0 / norm * 100000).rounded() / 100000 }
    print(String(data: try! JSONEncoder().encode(vector), encoding: .utf8)!)
    fflush(stdout)
}
