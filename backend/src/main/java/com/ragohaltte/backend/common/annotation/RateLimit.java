package com.ragohaltte.backend.common.annotation;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.util.concurrent.TimeUnit;

@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RateLimit {
    String key() default ""; // Unique key for the limit (e.g. "lottery_buy")
    int limit() default 1;   // Max requests
    int period() default 1;  // Time window
    TimeUnit unit() default TimeUnit.SECONDS;
}
