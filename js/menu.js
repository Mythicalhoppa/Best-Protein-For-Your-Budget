document.querySelectorAll('.menu-toggle').forEach(function(menu) {
    menu.querySelectorAll('a').forEach(function(link) {
        link.addEventListener('click', function() { menu.open = false; });
    });
    document.addEventListener('click', function(event) {
        if (!menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && menu.open) {
            menu.open = false;
            menu.querySelector('summary').focus();
        }
    });
});
