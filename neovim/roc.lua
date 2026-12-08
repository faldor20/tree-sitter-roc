vim.api.nvim_create_autocmd({ "BufEnter", "BufWinEnter" }, {
  pattern = "*.roc",
  command = "set filetype=roc",
})

vim.api.nvim_create_autocmd("User", {
  pattern = "TSUpdate",
  callback = function()
    require("nvim-treesitter.parsers").roc = {
      install_info = {
        url = "https://github.com/faldor20/tree-sitter-roc",
        files = { "src/parser.c", "src/scanner.c" },
      },
    }
  end,
})

vim.api.nvim_create_autocmd("FileType", {
  pattern = "roc",
  callback = function(ev)
    vim.treesitter.start(ev.buf, "roc")
  end,
})
