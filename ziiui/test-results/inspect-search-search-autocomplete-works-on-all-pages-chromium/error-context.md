# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: inspect-search.spec.js >> search autocomplete works on all pages
- Location: e2e\inspect-search.spec.js:3:1

# Error details

```
Test timeout of 30000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=f3e1]:
  - link "Skip to main content" [ref=f3e2] [cursor=pointer]:
    - /url: "#main"
  - generic [ref=f3e3]:
    - banner [ref=f3e4]:
      - generic [ref=f3e5]:
        - link "ziiui home" [ref=f3e6] [cursor=pointer]:
          - /url: index.html
          - img "ziiui" [ref=f3e7]
          - generic "This platform is in beta" [ref=f3e8]: BETA
        - navigation "Primary" [ref=f3e9]:
          - link "Components" [ref=f3e10] [cursor=pointer]:
            - /url: index.html
          - link "AI Editor" [ref=f3e12] [cursor=pointer]:
            - /url: ai.html
            - generic [aria-hidden] [ref=f3e13]: 
          - link "Docs" [ref=f3e15] [cursor=pointer]:
            - /url: docs.html
            - generic [aria-hidden] [ref=f3e16]: 
        - search [ref=f3e18]:
          - generic [aria-hidden]: 
          - searchbox "Search components" [active] [ref=f3e19]: h
          - text: 
          - generic [ref=f3e20] [cursor=pointer]: Ctrl K
        - generic [ref=f3e21]:
          - button "Toggle color theme" [ref=f3e22] [cursor=pointer]:
            - generic [aria-hidden] [ref=f3e23]: 
          - link "GitHub repository" [ref=f3e24] [cursor=pointer]:
            - /url: https://github.com/bhartshukla/ZIIUI_PLATEFORM_BETA
            - generic [aria-hidden] [ref=f3e25]: 
    - text: 
    - generic [ref=f3e26]:
      - generic [ref=f3e27]:
        - generic [ref=f3e28]:
          - generic [ref=f3e29]: Conversation
          - generic [ref=f3e30]: New AI session
        - log "AI conversation" [ref=f3e31]
        - generic [ref=f3e32]:
          - generic [ref=f3e33]: Describe the change you want to make
          - textbox "Describe the change you want to make" [ref=f3e34]:
            - /placeholder: Describe the change you want to make…
          - generic [ref=f3e35]:
            - generic [ref=f3e36]: Enter to send · Shift + Enter for newline
            - button "Generate" [ref=f3e37] [cursor=pointer]
      - generic [ref=f3e42]:
        - generic [ref=f3e43]:
          - generic [ref=f3e44]: Code editor
          - generic [ref=f3e45]:
            - button "Reset" [ref=f3e46] [cursor=pointer]:
              - generic [aria-hidden] [ref=f3e47]: 
              - text: Reset
            - button "Copy" [ref=f3e48] [cursor=pointer]:
              - generic [aria-hidden] [ref=f3e49]: 
              - text: Copy
            - button "Export" [ref=f3e50] [cursor=pointer]:
              - generic [aria-hidden] [ref=f3e51]: 
              - text: Export
            - generic [ref=f3e52] [cursor=pointer]:
              - checkbox "Auto preview" [ref=f3e53]
              - text: Auto preview
        - textbox "Edited component code" [ref=f3e54]
      - generic [ref=f3e55]:
        - generic [ref=f3e56]: Live preview
        - iframe [ref=f3e58]
  - status [ref=f3e59]: "Something went wrong: Cannot set properties of null (setting 'innerHTML')"
```