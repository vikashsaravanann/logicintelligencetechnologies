class Logic < Formula
  desc "Official CLI and local MCP bridge for Logic Super Intelligence (Logic Intelligence Technologies)"
  homepage "https://www.logicintelligencetechnologies.in/downloads"
  url "https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz"
  version "1.0.0"
  sha256 "886bfd963febbb988aaf4ebad7e0a0096ad6bafad81451f2833b7532f9ebd007"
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
