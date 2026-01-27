package com.ragohaltte.backend.common.config;

import com.ragohaltte.backend.common.security.JwtAuthenticationFilter;
import com.ragohaltte.backend.common.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtTokenProvider jwtTokenProvider;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .httpBasic(AbstractHttpConfigurer::disable)
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(request -> {
                var corsConfig = new org.springframework.web.cors.CorsConfiguration();
                // allowedOrigins 대신 allowedOriginPatterns 사용 (credentials와 함께 사용 가능)
                corsConfig.setAllowedOriginPatterns(java.util.List.of(
                    "http://localhost:*",
                    "http://127.0.0.1:*",
                    "https://i14b203.p.ssafy.io",
                    "null"));
                corsConfig.setAllowedMethods(
                    java.util.List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
                corsConfig.setAllowedHeaders(java.util.List.of("*"));
                corsConfig.setExposedHeaders(java.util.List.of("Authorization")); // Expose headers
                corsConfig.setAllowCredentials(true);
                return corsConfig;
            }))
            .sessionManagement(
                marketing -> marketing.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(authorize -> authorize
                .requestMatchers("/api/users/guest", "/api/users/login", "/api/users/signup")
                .permitAll()
                .requestMatchers("/api/auth/**")
                .permitAll() // Auth API (login, email verification, upgrade)
                .requestMatchers("/api/rankings/**").permitAll()
                .requestMatchers("/api/news/recent").permitAll() // Public: news history
                .requestMatchers("/api/stocks", "/api/stocks/**")
                .permitAll() // Public: stock list and details
                .requestMatchers("/api/lottery/**").permitAll() // Lottery API
                .requestMatchers("/api/trade/**").permitAll() // Trade API
                .requestMatchers("/api/holdings/**").permitAll() // Holdings API
                .requestMatchers("/api/users/**").permitAll() // User API
                .requestMatchers("/api/broadcast/**").permitAll() // Broadcast API
                .requestMatchers("/api/chat/**").permitAll() // Chat API
                .requestMatchers("/api/snapshot/**").permitAll() // Snapshot API
                .requestMatchers("/api/admin/**").permitAll() // Allow Admin API for testing
                .requestMatchers("/actuator/**", "/api/actuator/**").permitAll() // Monitoring
                // (Grafana/Prometheus)
                .requestMatchers("/ws/ragohaltte/**").permitAll() // WebSocket
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()
                .requestMatchers("/**/*.html", "/**/*.js", "/**/*.css").permitAll() // Static files
                .anyRequest().authenticated())
            .addFilterBefore(new JwtAuthenticationFilter(jwtTokenProvider),
                UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public WebSecurityCustomizer webSecurityCustomizer() {
        return (web) -> web.ignoring()
            .requestMatchers("/api/actuator/**", "/actuator/**");
    }
}
