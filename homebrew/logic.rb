class Logic < Formula
  desc "Official CLI and local MCP bridge for Logic Super Intelligence (Logic Intelligence Technologies)"
  homepage "https://www.logicintelligencetechnologies.in/downloads"
  version "1.0.0"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *std_npm_args, "@logic-intelligence/cli@#{version}"
    bin.install_symlink Dir["#{libexec}/bin/*"]
  end

  test do
    assert_match "Logic CLI", shell_output("#{bin}/logic --help")
  end
end
