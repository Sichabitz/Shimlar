# The game was written for PHP 4/5 and the old mysql_* functions, which PHP 7
# removed. 5.6 is the last version that can run it unmodified.
FROM php:5.6-apache

RUN docker-php-ext-install mysql && a2enmod rewrite

COPY docker/php.ini /usr/local/etc/php/conf.d/shimlar.ini
COPY docker/apache.conf /etc/apache2/sites-available/000-default.conf
COPY docker/jobs.sh /usr/local/bin/shimlar-jobs

COPY httpdocs /var/www/shimlar/httpdocs
COPY incz /var/www/shimlar/incz

# path hardcoded in writeLogFile(), incz/constvars.inc
RUN mkdir -p /var/www/shimlar.com/logs \
 && chown www-data /var/www/shimlar.com/logs \
 && chmod +x /usr/local/bin/shimlar-jobs
