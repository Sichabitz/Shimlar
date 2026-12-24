FROM php:8.4-apache

RUN docker-php-ext-install mysqli opcache && a2enmod rewrite headers

COPY docker/php.ini /usr/local/etc/php/conf.d/shimlar.ini
COPY docker/apache.conf /etc/apache2/sites-available/000-default.conf
COPY docker/jobs.sh /usr/local/bin/shimlar-jobs

COPY httpdocs /var/www/shimlar/httpdocs
COPY incz /var/www/shimlar/incz

# path hardcoded in writeLogFile(), incz/constvars.inc
RUN mkdir -p /var/www/shimlar.com/logs \
 && chown www-data /var/www/shimlar.com/logs \
 && chmod +x /usr/local/bin/shimlar-jobs

CMD ["sh", "-c", "php /var/www/shimlar/incz/upgrade.php apply && exec apache2-foreground"]
