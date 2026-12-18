/* Public product URLs identify an entry; destinations are always rechecked against the catalogue. */
(()=>{'use strict';window.STProductLinks={href(product){const u=new URL('/in/product/',location.origin);u.searchParams.set('app',product.url);u.searchParams.set('name',product.label);return u.href}}})();
