class Logic < Formula
  desc "Official CLI and local MCP bridge for Logic Super Intelligence (Logic Intelligence Technologies)"
  homepage "https://www.logicintelligencetechnologies.in/downloads"
  url "https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz"
  version "1.0.0"
  sha256 "bbf6816e44621877d51b9b456f9a52a1d19f6d78626145a07e60ea9465b5936e"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *std_npm_args, "."
    bin.install_symlink Dir["#{libexec}/bin/*"]
  end

  test do
    assert_match "Logic CLI", shell_output("#{bin}/logic --help")
  end
end
