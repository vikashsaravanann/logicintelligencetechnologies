class Logic < Formula
  desc "Official CLI and local MCP bridge for Logic Super Intelligence (Logic Intelligence Technologies)"
  homepage "https://www.logicintelligencetechnologies.in/downloads"
  url "https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz"
  version "1.0.0"
  sha256 "8a9155b2d53563f83b1c603a397a7b3698e1abaa43a9d04a7ad1036b56328aa8"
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
