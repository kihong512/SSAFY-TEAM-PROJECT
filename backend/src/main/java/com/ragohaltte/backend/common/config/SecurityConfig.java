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
import org.springframework.http.HttpMethod;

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
                                                        "https://i14b203.p.ssafy.io"));
                                        corsConfig.setAllowedMethods(
                                                        java.util.List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
                                        corsConfig.setAllowedHeaders(java.util.List.of("*"));
                                        corsConfig.setExposedHeaders(java.util.List.of("Authorization")); // Expose
                                                                                                          // headers
                                        corsConfig.setAllowCredentials(true);
                                        return corsConfig;
                                }))
                                .sessionManagement(
                                                marketing -> marketing
                                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                                .authorizeHttpRequests(authorize -> authorize
                                                // Self-Delete (Authenticated User) - Explicitly allowed first
                                                .requestMatchers(HttpMethod.DELETE, "/api/users/me").authenticated()

                                                // Public Endpoints
                                                .requestMatchers("/api/users/guest", "/api/users/login",
                                                                "/api/users/signup")
                                                .permitAll()
                                                .requestMatchers("/api/auth/**").permitAll()
                                                .requestMatchers("/api/rankings/**").permitAll()
                                                .requestMatchers("/api/news/recent").permitAll()
                                                .requestMatchers("/api/stocks", "/api/stocks/**").permitAll() // Public:
                                                                                                              // stock
                                                                                                              // list
                                                                                                              // and
                                                                                                              // details
                                                // Public: Lottery Info
                                                .requestMatchers("/api/lottery/current", "/api/lottery/history",
                                                                "/api/lottery/winners", "/api/lottery/participants")
                                                .permitAll()
                                                // Public: Game Status (for Progress Bar)
                                                .requestMatchers("/api/admin/game/status").permitAll()

                                                // Admin Secured Endpoints
                                                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.GET, "/api/users").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/users/{userId}/balance")
                                                .hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.DELETE, "/api/users/{userId}")
                                                .hasRole("ADMIN")

                                                // Write for Admin
                                                .requestMatchers(HttpMethod.POST, "/api/notices/**").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.PUT, "/api/notices/**").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.DELETE, "/api/notices/**").hasRole("ADMIN")
                                                // Read for All
                                                .requestMatchers(HttpMethod.GET, "/api/notices/**").permitAll()

                                                // Monitoring & Static Files
                                                .requestMatchers("/actuator/health").permitAll()
                                                .requestMatchers("/actuator/**", "/api/actuator/**").hasRole("ADMIN")
                                                .requestMatchers("/ws/ragohaltte/**").permitAll()
                                                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()
                                                .requestMatchers("/**/*.html", "/**/*.js", "/**/*.css").permitAll()

                                                // Admin Secured Endpoints

                                                // All other requests require authentication (Trade, Lottery, Holdings,
                                                // Other
                                                // User APIs)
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
