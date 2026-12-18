class Logic < Formula
  desc "Official CLI and local MCP bridge for Logic Super Intelligence (Logic Intelligence Technologies)"
  homepage "https://www.logicintelligencetechnologies.in/downloads"
  url "https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz"
  version "1.0.0"
  sha256 "750aece9c2afad0ff535ce452d022dd6ed00266db4f0ceb9921ee403a4050043"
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
