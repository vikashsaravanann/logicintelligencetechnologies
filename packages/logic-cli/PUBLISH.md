# Publishing `@logic-intelligence/cli` and `@logic-intelligence/mcp` to npmjs.org (Optional Future Step)

Self-hosted tarballs (`public/downloads/logic-cli.tgz` and `public/downloads/logic-mcp.tgz`) already work globally with zero `E404` errors today. When you are ready to mirror releases onto the public `npmjs.org` `@logic-intelligence` scope:

1. **Create / verify npm organization & login:**
   ```bash
   npm login
   # Ensure the @logic-intelligence scope exists under your npmjs.org account
   ```
2. **Verify packed tarballs cleanly first:**
   ```bash
   npm run pack:cli
   ```
3. **Publish both zero-dependency packages publicly:**
   ```bash
   npm run publish:cli
   ```
   (Runs `npm publish --access public` inside `packages/logic-cli` and `packages/logic-mcp`.)
