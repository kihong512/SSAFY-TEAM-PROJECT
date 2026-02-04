package com.ragohaltte.backend.common.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.UnsupportedJwtException;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.security.Key;
import java.util.Arrays;
import java.util.Collection;
import java.util.Date;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class JwtTokenProvider {

    private static final String AUTHORITIES_KEY = "auth";
    // 1 Day for User Access Token
    private static final long ACCESS_TOKEN_EXPIRE_TIME = 1000 * 60 * 60 * 24;
    // 30 Days for Guest Access Token
    private static final long GUEST_TOKEN_EXPIRE_TIME = 1000L * 60 * 60 * 24 * 30;
    private final Key key;
    private final CustomUserDetailsService customUserDetailsService;

    public JwtTokenProvider(@Value("${custom.jwt.secret}") String secretKey,
        CustomUserDetailsService customUserDetailsService) {
        byte[] keyBytes = Decoders.BASE64.decode(secretKey);
        this.key = Keys.hmacShaKeyFor(keyBytes);
        this.customUserDetailsService = customUserDetailsService;
    }

    public String createToken(Authentication authentication) {
        String authorities = authentication.getAuthorities().stream()
            .map(GrantedAuthority::getAuthority)
            .collect(Collectors.joining(","));

        long now = (new Date()).getTime();
        Date accessTokenExpiresIn = new Date(now + ACCESS_TOKEN_EXPIRE_TIME);

        return Jwts.builder()
            .setSubject(authentication.getName())
            .claim(AUTHORITIES_KEY, authorities)
            .setExpiration(accessTokenExpiresIn)
            .signWith(key, SignatureAlgorithm.HS512)
            .compact();
    }

    // Guest Token Creation Helper
    public String createGuestToken(String guestIdentifier) {
        // [Fix] 게스트는 30일 동안 유지
        return createToken(guestIdentifier, "ROLE_GUEST", GUEST_TOKEN_EXPIRE_TIME);
    }

    // 오버로딩: 만료 시간 지정 가능
    public String createToken(String subject, String role, long expireTime) {
        long now = (new Date()).getTime();
        Date accessTokenExpiresIn = new Date(now + expireTime);

        return Jwts.builder()
            .setSubject(subject)
            .claim(AUTHORITIES_KEY, role)
            .setExpiration(accessTokenExpiresIn)
            .signWith(key, SignatureAlgorithm.HS512)
            .compact();
    }

    public String createToken(String subject, String role) {
        // 기본 24시간 사용
        return createToken(subject, role, ACCESS_TOKEN_EXPIRE_TIME);
    }

    public Authentication getAuthentication(String accessToken) {
        // parse claims
        Claims claims = parseClaims(accessToken);

        if (claims.get(AUTHORITIES_KEY) == null) {
            throw new RuntimeException("권한 정보가 없는 토큰입니다.");
        }

        Collection<? extends GrantedAuthority> authorities = Arrays
            .stream(claims.get(AUTHORITIES_KEY).toString().split(","))
            .map(SimpleGrantedAuthority::new)
            .collect(Collectors.toList());

        // Load actual User entity using CustomUserDetailsService
        String subject = claims.getSubject(); // guestIdentifier or loginId
        UserDetails userDetails = customUserDetailsService.loadUserByUsername(subject);

        return new UsernamePasswordAuthenticationToken(userDetails, "", authorities);
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token);
            return true;
        } catch (io.jsonwebtoken.security.SecurityException | MalformedJwtException e) {
            log.info("잘못된 JWT 서명입니다.");
        } catch (ExpiredJwtException e) {
            log.info("만료된 JWT 토큰입니다.");
        } catch (UnsupportedJwtException e) {
            log.info("지원되지 않는 JWT 토큰입니다.");
        } catch (IllegalArgumentException e) {
            log.info("JWT 토큰이 잘못되었습니다.");
        }
        return false;
    }

    private Claims parseClaims(String accessToken) {
        try {
            return Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(accessToken)
                .getBody();
        } catch (ExpiredJwtException e) {
            return e.getClaims();
        }
    }

    /**
     * JWT 토큰을 담은 HttpOnly 쿠키 생성
     */
    public ResponseCookie createCookie(String token, long expireTime) {
        return ResponseCookie.from("auth_token", token)
            .httpOnly(true)
            .secure(false) // Localhost 테스트를 위해 false (배포 시 true 권장, 또는 로직 분기)
            .path("/")
            .maxAge(expireTime / 1000) // 밀리초 -> 초
            .sameSite("Lax") // CSRF 완화 + 페이지 이동 시 쿠키 전송
            .build();
    }

    // 일반 유저 쿠키 (24시간)
    public org.springframework.http.ResponseCookie createUserCookie(String token) {
        return createCookie(token, ACCESS_TOKEN_EXPIRE_TIME);
    }

    // 게스트 유저 쿠키 (30일)
    public org.springframework.http.ResponseCookie createGuestCookie(String token) {
        return createCookie(token, GUEST_TOKEN_EXPIRE_TIME);
    }

    // 로그아웃용 쿠키 (즉시 만료)
    public org.springframework.http.ResponseCookie createLogoutCookie() {
        return ResponseCookie.from("auth_token", "")
            .httpOnly(true)
            .secure(false) // Localhost용
            .path("/")
            .maxAge(0) // 즉시 만료
            .sameSite("Lax")
            .build();
    }
}
















































































































