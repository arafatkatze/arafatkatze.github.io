# Pages and project cards with `redirect:` in their front matter render a
# meta-refresh page that forwards to another URL. Search engines report those
# as "Page with redirect", so keep them out of sitemap.xml and list only the
# page they forward to.
Jekyll::Hooks.register :site, :post_read do |site|
  (site.pages + site.documents).each do |doc|
    doc.data["sitemap"] = false if doc.data["redirect"]
  end
end
