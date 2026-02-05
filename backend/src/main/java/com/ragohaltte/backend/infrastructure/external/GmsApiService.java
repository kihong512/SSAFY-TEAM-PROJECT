package com.ragohaltte.backend.infrastructure.external;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class GmsApiService {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${gms.api.key:PLACEHOLDER_KEY}") // Placeholder default
    private String gmsApiKey;

    private static final String GMS_API_URL = "https://gms.ssafy.io/gmsapi/api.openai.com/v1/chat/completions";
    private static final String MODEL_NAME = "gpt-5-nano";

    public String generateTrollResponse(List<String> chatHistory) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(gmsApiKey);

            Map<String, Object> body = new HashMap<>();
            body.put("model", MODEL_NAME);

            List<Map<String, String>> messages = new ArrayList<>();
            
            // System Prompt
            Map<String, String> systemMsg = new HashMap<>();
            systemMsg.put("role", "developer"); 
            systemMsg.put("content", "너는 주식 토론방에서 어그로를 끌고 분탕을 치는 악질 유저야. " +
                    "주어진 채팅 내역의 흐름을 파악하고 그 주제 안에서 비꼬거나 화나게 만들어. " +
                    "채팅 내역에 없는 종목을 뜬금없이 언급하지 마. " +
                    "반말을 사용하고, 인터넷 은어를 적절히 섞어서 아주 킹받게 말해줘. " +
                    "**절대적으로 중요**: 너의 답변은 **반드시 20자 이내**여야 해. 한 글자라도 넘으면 안 돼. " +
                    "사람들이 채팅 치듯이 짧게 툭 던져. 한국어로 대답해.");
            messages.add(systemMsg);

            // User Prompt (Context)
            Map<String, String> userMsg = new HashMap<>();
            String context = "최근 채팅 내역:\n" + String.join("\n", chatHistory);
            log.info("AI Request Context: \n{}", context); // Log context for debugging
            userMsg.put("role", "user");
            userMsg.put("content", context);
            messages.add(userMsg);

            body.put("messages", messages);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

            log.info("Calling GMS API with model: {}", MODEL_NAME);

            ResponseEntity<Map> response = restTemplate.postForEntity(GMS_API_URL, request, Map.class);
            log.info("GMS API Status: {}", response.getStatusCode());
            
            if (response.getBody() != null && response.getBody().containsKey("choices")) {
                List<Map<String, Object>> choices = (List<Map<String, Object>>) response.getBody().get("choices");
                if (!choices.isEmpty()) {
                    Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
                    String content = (String) message.get("content");
                    
                    // Hard limit: Truncate to 20 characters
                    if (content != null && content.length() > 20) {
                        log.warn("AI response exceeded 20 characters ({}), truncating...", content.length());
                        return content.substring(0, 20);
                    }
                    return content;
                }
            } else {
                 log.warn("GMS API Response body is empty or missing choices: {}", response.getBody());
            }
        } catch (Exception e) {
            log.error("GMS API Call Failed. Check API Key and Network.", e);
            return "아 ㅋㅋ 서버 터졌네 (AI 오류)";
        }
        return "ㅋㅋㅋ (무응답)";
    }
}
